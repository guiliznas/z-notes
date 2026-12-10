import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
  StyleSheet,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { FolderTreeNode, FolderWithCount, NoteViewFilter } from "@z-notes/shared";
import { useFolders, useCreateFolder, useUpdateFolder, useDeleteFolder } from "../hooks/useFolders";
import FolderModal from "./FolderModal";
import Icon from "./Icon";

interface FolderDrawerProps {
  visible: boolean;
  onClose: () => void;
  selectedFolderId: number | null;
  selectedView: NoteViewFilter;
  onSelectView: (view: NoteViewFilter) => void;
  onSelectFolder: (folderId: number, folderName: string) => void;
  onOpenSettings?: () => void;
}

export default function FolderDrawer({
  visible,
  onClose,
  selectedFolderId,
  selectedView,
  onSelectView,
  onSelectFolder,
  onOpenSettings,
}: FolderDrawerProps) {
  const insets = useSafeAreaInsets();
  const { data: folders, isPending } = useFolders();
  const createFolder = useCreateFolder();
  const updateFolder = useUpdateFolder();
  const deleteFolder = useDeleteFolder();

  // O Modal nativo com animationType="slide" sempre sobe de baixo. A gaveta
  // anima sozinha: painel desliza da esquerda (translateX) e o fundo faz fade.
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, progress]);
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-340, 0] });

  const [modalVisible, setModalVisible] = useState(false);
  const [editingFolder, setEditingFolder] = useState<{ id: number; name: string } | null>(null);
  const [parentFolder, setParentFolder] = useState<{ id: number; name: string } | null>(null);

  const handleOpenCreateRoot = () => {
    setEditingFolder(null);
    setParentFolder(null);
    setModalVisible(true);
  };

  const handleOpenCreateSub = (parent: FolderWithCount) => {
    setEditingFolder(null);
    setParentFolder({ id: parent.id, name: parent.name });
    setModalVisible(true);
  };

  const handleOpenRename = (folder: { id: number; name: string }) => {
    setParentFolder(null);
    setEditingFolder(folder);
    setModalVisible(true);
  };

  const handleSaveModal = (name: string) => {
    if (editingFolder) {
      updateFolder.mutate({ id: editingFolder.id, input: { name } });
    } else if (parentFolder) {
      createFolder.mutate({ name, parentId: parentFolder.id });
    } else {
      createFolder.mutate({ name });
    }
  };

  const handleDelete = (folder: { id: number; name: string }) => {
    Alert.alert(
      "Excluir pasta",
      `Deseja excluir a pasta "${folder.name}"? As notas dela serão movidas para a lixeira.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => deleteFolder.mutate(folder.id),
        },
      ],
    );
  };

  return (
    <Modal visible={visible || mounted} animationType="none" transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.container}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}
        />
        <Animated.View
          style={[
            styles.drawer,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom, paddingLeft: insets.left, transform: [{ translateX }] },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>z-notes</Text>
            <View style={styles.headerActions}>
              {onOpenSettings && (
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  accessibilityLabel="Configurações"
                >
                  <Icon name="settings" size={18} color="#ebebf5" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={onClose}
                accessibilityLabel="Fechar gaveta"
              >
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView style={styles.content}>
            <Text style={styles.sectionHeader}>Vistas</Text>

            <TouchableOpacity
              style={[
                styles.navItem,
                selectedFolderId === null && selectedView === "pinned" && styles.navItemActive,
              ]}
              onPress={() => {
                onSelectView("pinned");
                onClose();
              }}
            >
              <View style={styles.navIconSlot}><Icon name="pin" size={16} color="#ebebf5" /></View>
              <Text style={styles.navText}>Fixadas</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                selectedFolderId === null && selectedView === "active" && styles.navItemActive,
              ]}
              onPress={() => {
                onSelectView("active");
                onClose();
              }}
            >
              <View style={styles.navIconSlot}><Icon name="note" size={16} color="#ebebf5" /></View>
              <Text style={styles.navText}>Todas as notas</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                selectedFolderId === null && selectedView === "archived" && styles.navItemActive,
              ]}
              onPress={() => {
                onSelectView("archived");
                onClose();
              }}
            >
              <View style={styles.navIconSlot}><Icon name="archive" size={16} color="#ebebf5" /></View>
              <Text style={styles.navText}>Arquivadas</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.navItem,
                selectedFolderId === null && selectedView === "trash" && styles.navItemActive,
              ]}
              onPress={() => {
                onSelectView("trash");
                onClose();
              }}
            >
              <View style={styles.navIconSlot}><Icon name="trash" size={16} color="#ebebf5" /></View>
              <Text style={styles.navText}>Lixeira</Text>
            </TouchableOpacity>

            <View style={styles.folderSectionHeader}>
              <Text style={styles.sectionHeader}>Pastas</Text>
              <TouchableOpacity onPress={handleOpenCreateRoot} style={styles.addFolderBtn}>
                <Text style={styles.addFolderText}>+ Nova</Text>
              </TouchableOpacity>
            </View>

            {isPending && <Text style={styles.loadingText}>Carregando pastas...</Text>}

            {!isPending && (folders ?? []).length === 0 && (
              <Text style={styles.emptyText}>Nenhuma pasta criada</Text>
            )}

            {(folders ?? []).map((node: FolderTreeNode) => {
              const isRootActive = selectedFolderId === node.id;
              return (
                <View key={node.id} style={styles.treeNode}>
                  <View style={[styles.folderRow, isRootActive && styles.folderRowActive]}>
                    <TouchableOpacity
                      style={styles.folderMain}
                      onPress={() => {
                        onSelectFolder(node.id, node.name);
                        onClose();
                      }}
                    >
                      <View style={styles.navIconSlot}><Icon name="folder" size={16} color="#8e8e93" /></View>
                      <Text style={styles.folderName} numberOfLines={1}>
                        {node.name}
                      </Text>
                      <Text style={styles.badge}>{node.noteCount}</Text>
                    </TouchableOpacity>

                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleOpenCreateSub(node)}
                        accessibilityLabel={`Adicionar subpasta em ${node.name}`}
                      >
                        <Text style={styles.actionText}>+↳</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleOpenRename(node)}
                        accessibilityLabel={`Renomear ${node.name}`}
                      >
                        <Icon name="edit" size={14} color="#8e8e93" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => handleDelete(node)}
                        accessibilityLabel={`Excluir ${node.name}`}
                      >
                        <Icon name="trash" size={14} color="#8e8e93" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {(node.children ?? []).map((child: FolderWithCount) => {
                    const isChildActive = selectedFolderId === child.id;
                    return (
                      <View
                        key={child.id}
                        style={[
                          styles.folderRow,
                          styles.subfolderRow,
                          isChildActive && styles.folderRowActive,
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.folderMain}
                          onPress={() => {
                            onSelectFolder(child.id, child.name);
                            onClose();
                          }}
                        >
                          <View style={styles.subIconSlot}>
                            <Text style={styles.subIcon}>↳</Text>
                            <Icon name="folder" size={14} color="#8e8e93" />
                          </View>
                          <Text style={styles.folderName} numberOfLines={1}>
                            {child.name}
                          </Text>
                          <Text style={styles.badge}>{child.noteCount}</Text>
                        </TouchableOpacity>

                        <View style={styles.actions}>
                          <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={() => handleOpenRename(child)}
                            accessibilityLabel={`Renomear ${child.name}`}
                          >
                            <Icon name="edit" size={14} color="#8e8e93" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.actionBtn}
                            onPress={() => handleDelete(child)}
                            accessibilityLabel={`Excluir ${child.name}`}
                          >
                            <Icon name="trash" size={14} color="#8e8e93" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
        </Animated.View>

        <FolderModal
          visible={modalVisible}
          initialName={editingFolder?.name ?? ""}
          parentName={parentFolder?.name ?? null}
          onSave={handleSaveModal}
          onClose={() => setModalVisible(false)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
  },
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  drawer: {
    width: "82%",
    maxWidth: 340,
    backgroundColor: "#1c1c1e",
    height: "100%",
    borderRightWidth: 0.5,
    borderRightColor: "#414144",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: "#414144",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#eceff1",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBtn: {
    padding: 6,
  },
  iconText: {
    fontSize: 18,
  },
  closeText: {
    color: "#b0bec5",
    fontSize: 20,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  sectionHeader: {
    color: "#b0bec5",
    fontSize: 12,
    textTransform: "uppercase",
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
    paddingHorizontal: 8,
  },
  folderSectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  addFolderBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  addFolderText: {
    color: "#ffc107",
    fontSize: 13,
    fontWeight: "600",
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginBottom: 2,
  },
  navItemActive: {
    backgroundColor: "#28282a",
  },
  navIconSlot: {
    marginRight: 10,
    width: 18,
    alignItems: "center",
  },
  subIconSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginRight: 8,
  },
  subIcon: {
    fontSize: 14,
    color: "#b0bec5",
  },
  navText: {
    color: "#eceff1",
    fontSize: 15,
    fontWeight: "500",
  },
  treeNode: {
    marginBottom: 4,
  },
  folderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  subfolderRow: {
    paddingLeft: 24,
  },
  folderRowActive: {
    backgroundColor: "#28282a",
  },
  folderMain: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  folderName: {
    color: "#eceff1",
    fontSize: 15,
    flex: 1,
  },
  badge: {
    color: "#b0bec5",
    fontSize: 12,
    marginLeft: 6,
    marginRight: 6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  actionBtn: {
    padding: 4,
  },
  actionText: {
    fontSize: 14,
    color: "#b0bec5",
  },
  loadingText: {
    color: "#b0bec5",
    padding: 12,
    fontSize: 14,
  },
  emptyText: {
    color: "#b0bec5",
    padding: 12,
    fontSize: 13,
  },
});
